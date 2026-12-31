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
 *   kind 1 earth    spin + tilt (style.w = 1), rim light on the left limb.
 *                   Product impacts (Our Products) deform the sphere particles
 *                   before the spin: per slot i, uImpDir = the site (unit,
 *                   Earth's own frame), uImpA = (crater, shock, glow, bloom),
 *                   uImpB = (badge reveal, hover): the badge's background is
 *                   the globe's own particles turning the product's colour.
 *                   The crater pushes particles outward into a raised rim and
 *                   dips the centre; the shockwave lifts and flashes a ring
 *                   running across the surface; glow and bloom tint particles
 *                   near the site in uImpColor (the product's colour).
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
 *   kind 11 grid    the Clarity lattice: exact points, no resting drift
 *
 * style.x is white → green (0..1).
 * Then divergence-free flow drift (ABC flow) × uNoise, size attenuation, and
 * uDim (the whole world dims so the words lead in Principles).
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
uniform vec2 uSoft;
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
uniform vec3 uImpDir[4];
uniform vec2 uImpB[4]; // badge: (reveal, hover)
uniform vec3 uImpColor[4];
uniform vec4 uImpA[4];
uniform float uDive;     // 0..1: the camera's dive into a crater
uniform float uMinDepth; // point sizes stop growing nearer than this (the dive)

varying float vAlpha;
varying vec3 vColor;

// Impact tint for this particle (set while placing an Earth side).
vec3 gTint;
float gTintAmt;
float gBoost;
float gDimK;  // crater floor: dimmer
float gNear;  // near an impact: no green (see main)
float gLit;   // rim, streak, shock and bloom light: a brightness floor
float gBadge; // behind the product's mark: the surface turns its colour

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

// x², safe for negative x (pow(x, 2.0) is undefined there: NaN on some GPUs).
float sq(float x) { return x * x; }

// A product impact on the unit sphere (Earth's own frame), for each slot:
// a clean circular crater (raised Gaussian rim lit in the product's colour,
// brightest on the rim line; a sunken, dimmer floor), 10 thin streaks
// radiating from the rim and fading with distance, the shockwave and bloom.
vec3 impactDeform(vec3 p) {
  vec3 n = p;
  float r = 1.0;
  for (int i = 0; i < 4; i++) {
    vec4 A = uImpA[i];
    if (A.x + A.y + A.z + A.w <= 0.0) continue;
    vec3 D = uImpDir[i];
    float c = clamp(dot(n, D), -1.0, 1.0);
    float ang = acos(c);
    const float R0 = 0.17; // crater radius (radians)
    float tint = 0.0;
    float boost = 0.0;
    vec3 tg = n - D * c;
    float tl = length(tg);
    if (tl > 1e-5) tg /= tl;
    vec2 B = uImpB[i];
    if (A.x > 0.0 && ang < R0 * 1.6 && tl > 1e-5) {
      // Gently gather the floor toward the rim, so the rim reads as a line
      // (not while the badge shows: the floor stays evenly filled behind it).
      float u0 = ang / R0;
      float na = ang + A.x * (1.0 - B.x) * 0.22 * R0 * (1.0 - smoothstep(0.0, 1.0, u0)) * smoothstep(0.0, 0.3, u0);
      n = D * cos(na) + tg * sin(na);
      ang = na;
    }
    float u = ang / R0;
    float rimLine = 1.6 * exp(-sq((u - 1.0) / 0.09));
    float floorK = A.x * (1.0 - B.x) * (1.0 - smoothstep(0.75, 0.97, u));
    // Raised rim (Gaussian), sunken floor.
    r += A.x * (0.04 * exp(-sq((u - 1.0) / 0.2)) - 0.045 * (1.0 - smoothstep(0.6, 0.95, u)));
    gDimK = min(gDimK, 1.0 - 0.5 * floorK);
    // Streaks: 10 sectors around the site, each with one thin ray of its own
    // length, starting at the rim and fading out across the surface.
    vec3 b1 = normalize(cross(D, abs(D.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
    vec3 b2 = cross(D, b1);
    float sx = atan(dot(tg, b2), dot(tg, b1)) / 6.2831853 * 10.0 + 0.5;
    float j = floor(sx);
    float h = fract(sin((j + float(i) * 17.0) * 12.9898) * 43758.5453);
    float ray = exp(-sq((fract(sx) - 0.5 - (h - 0.5) * 0.45) / 0.11));
    float reach = R0 * (2.0 + 1.6 * h);
    float along = clamp((ang - R0 * 1.12) / (reach - R0 * 1.12), 0.0, 1.0);
    float streak = A.x * ray * smoothstep(R0 * 1.08, R0 * 1.25, ang) * (1.0 - along) * (1.0 - 0.5 * along);
    // Light: brightest on the rim line, faint on the floor, the streaks.
    float lit = max(A.z, A.x * 0.4);
    float g = lit * (rimLine + 0.18 * floorK) + streak * (0.75 + 0.3 * A.z);
    if (A.y > 0.0 && A.y < 1.0) {
      // Shockwave: a ring running outward across the surface lifts and flashes.
      float band = exp(-sq((ang - A.y * 1.3) / 0.07)) * (1.0 - A.y);
      r += band * 0.035;
      tint = max(tint, band * 1.3);
      boost += band * 2.0;
      gLit = max(gLit, band);
      gNear = max(gNear, 1.0 - smoothstep(A.y * 1.3 + 0.12, A.y * 1.3 + 0.3, ang));
    }
    // The badge (reveal): the globe's own particles around the site turn the
    // product's colour, fully near the centre (behind the mark), fading back
    // to the Earth's colours by just past the rim. The only glow: those near
    // the centre slightly brighter, pulsing slowly (hover: brighter, and the
    // area breathes a little).
    if (B.x > 0.0) {
      float breath = 1.0 + B.y * 0.06 * sin(uTime * 2.6);
      // Full colour over the whole floor, right up to the rim (no dark band),
      // fading back to the Earth's colours just outside it.
      float badge = B.x * (1.0 - smoothstep(R0 * 1.02 * breath, R0 * 1.6 * breath, ang));
      float centre = 1.0 - smoothstep(0.0, R0 * 0.9 * breath, ang);
      float pulse = 0.5 + 0.5 * sin(uTime * 1.75);
      tint = max(tint, badge);
      gBadge = max(gBadge, badge);
      boost += B.x * centre * (0.35 + 0.35 * pulse + 0.8 * B.y);
    }
    float b = A.w * exp(-sq(ang / 0.26));
    tint = max(tint, max(min(g, 1.0), b));
    gLit = max(gLit, min(1.0, max(g, b)));
    boost += g * 1.8 + b * 4.0;
    // No green in and right around the crater (purple over green would add
    // up to blue); the land beyond keeps the Earth's normal colours.
    gNear = max(gNear, max(max(A.x, A.z), A.w) * (1.0 - smoothstep(R0 * 1.6, R0 * 2.2, ang)));
    if (tint > gTintAmt) gTint = uImpColor[i];
    gTintAmt = max(gTintAmt, tint);
    gBoost = max(gBoost, boost);
  }
  return n * r;
}

void placeSide(float kind, vec3 p, vec3 alt, vec4 st, vec4 fx, vec3 scale, vec3 offset,
               out vec3 outP, out float alpha, out float green) {
  alpha = st.y;
  green = st.x;

  int k = int(kind + 0.5);

  if (k == 1) {
    // Earth
    if (st.w > 0.5) p = uSpin * impactDeform(p);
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

  if (k == 11) {
    // Clarity grid: exact lattice points (no drift is added for this kind).
    outP = p * scale + offset;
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
  gTint = WHITE;
  gTintAmt = 0.0;
  gBoost = 0.0;
  gDimK = 1.0;
  gNear = 0.0;
  gLit = 0.0;
  gBadge = 0.0;
  float t = clamp((uMix - aRand * uStagger) / (1.0 - uStagger), 0.0, 1.0);
  float e = easeInOutCubic(t);

  vec3 a; float alphaA; float greenA;
  vec3 b; float alphaB; float greenB;
  placeSide(uFromKind, aFrom, aFromAlt, aStyleFrom, uFromFx, uFromScale, uFromOffset, a, alphaA, greenA);
  placeSide(uToKind, aTo, aToAlt, aStyleTo, uToFx, uToScale, uToOffset, b, alphaB, greenB);
  vec3 p = mix(a, b, e);
  float alpha = mix(alphaA, alphaB, e);
  // Green fades out on and right around a crater, and on any particle lit
  // in the product's colour, so purple and green never meet (additively they
  // would turn blue). The land around keeps its normal colours.
  float greenKeep = (1.0 - gNear) * (1.0 - clamp(gTintAmt * 2.0, 0.0, 1.0));
  greenA *= greenKeep;
  greenB *= greenKeep;
  vec3 colA = mix(WHITE, GREEN, greenA);
  vec3 colB = mix(WHITE, GREEN, greenB);
  vec3 col = mix(colA, colB, e);
  float size = mix(aStyleFrom.z, aStyleTo.z, e);

  // Earth lighting: rim on the left limb, dim back hemisphere.
  float earthA = (uFromKind > 0.5 && uFromKind < 1.5) ? aStyleFrom.w : 0.0;
  float earthB = (uToKind > 0.5 && uToKind < 1.5) ? aStyleTo.w : 0.0;
  float earthW = earthA * (1.0 - e) + earthB * e;
  vec3 ls = uSpin * (earthB > 0.5 ? aTo : aFrom);
  // The rim light assumes the camera in front; during the dive it fades out
  // and the back hemisphere is judged from the real camera (seen side-on
  // from close up, the lit limb would stack into a bright fan).
  float rim = smoothstep(0.55, 0.97, -ls.x) * smoothstep(-0.45, 0.2, ls.z) * earthW * (1.0 - uDive);
  float towardCam = mix(ls.z, dot(ls, normalize(cameraPosition - p)) * 1.6 - 0.1, uDive);
  float facing = mix(1.0, mix(0.16, 1.0, smoothstep(-0.55, 0.45, towardCam)), earthW);
  float imp = clamp(gTintAmt, 0.0, 1.0) * earthW;
  col = mix(col, gTint, imp);
  alpha *= (1.0 + gBoost * earthW) * mix(1.0, gDimK, earthW);
  // During the dive the coastline must read around the crater: land
  // brighter, ocean dimmer (style.y = brightness; land >= 0.26).
  float landK = smoothstep(0.17, 0.25, mix(aStyleFrom.y, aStyleTo.y, e));
  float diveW = uDive * earthW * (1.0 - gBadge);
  alpha *= mix(1.0, mix(0.4, 2.6, landK), diveW);
  size *= mix(1.0, mix(0.85, 1.2, landK), diveW);
  // Behind the mark, land and ocean particles alike carry the colour evenly.
  alpha = mix(alpha, max(alpha, 1.35), gBadge * earthW);
  size *= 1.0 + 0.35 * gBadge * earthW; // the floor reads as evenly as the rim
  alpha = max(alpha, gLit * earthW);
  size = mix(size, max(size, 0.85), step(0.01, gLit * earthW)) * (1.0 + imp * 0.6 + gLit * earthW);
  col = mix(col, WHITE, gLit * earthW * 0.22); // the lit rim's hot line

  // Coloured particles add up where they overlap, past their own colour (purple
  // to magenta, green to cyan). uSoft (size, brightness) tones them down on a
  // phone held sideways, where everything overlaps more; (1, 1) elsewhere.
  float hue = max(imp, mix(greenA, greenB, e) * (1.0 - earthW));
  size *= mix(1.0, uSoft.x, hue);
  alpha *= mix(1.0, uSoft.y, hue);

  // Flow drift (ABC flow, divergence-free) + overheating jitter.
  vec3 q = p * 1.6 + aRand * 6.2831;
  vec3 flow = vec3(sin(q.y + uTime * 0.55), sin(q.z + uTime * 0.47), sin(q.x + uTime * 0.61));
  float inFlight = sin(3.14159 * e);
  // The Clarity grid is exact: no resting drift (stacked node particles
  // would smear into streaks), only the in-flight drift while it forms.
  float precise = (uFromKind > 10.5 ? 1.0 - e : 0.0) + (uToKind > 10.5 ? e : 0.0);
  p += flow * ((0.008 + uNoise * 0.022) * (1.0 - precise) + inFlight * 0.28);
  vec3 jitter = vec3(sin(uTime * 23.0 + aRand * 91.0), sin(uTime * 19.0 + aRand * 57.0), sin(uTime * 29.0 + aRand * 13.0));
  p += jitter * uNoise * 0.006;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = max(1.0, uSize * size * uPixelRatio * (4.0 / max(-mv.z, uMinDepth)) * (1.0 + rim * 0.35));

  vAlpha = max(0.0, alpha) * facing * (1.0 + rim * 1.4) * uDim;
  vColor = mix(col, GREEN, clamp(rim * 0.9, 0.0, 1.0) * (1.0 - imp) * (1.0 - gNear));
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

/**
 * The asteroid (Our Products): one small Points object reused for every
 * product. aRole 0 = head (a tight cluster with a bright core), 1 = trail
 * (tapering behind the head and fading), 2 = spark (part of the head until
 * contact, then arcs out across the surface and falls back). uFly 0 → 1 runs
 * the head from uStart to uEnd (the impact site); uSpark 0 → 1 runs the
 * sparks after contact, while the head and trail fade. All in world space;
 * uN is the surface normal at the site, uT1 / uT2 its tangents.
 */
export const asteroidVertexShader = /* glsl */ `
attribute vec4 aSeed;
attribute float aRole;

uniform vec3 uStart;
uniform vec3 uEnd;
uniform vec3 uN;
uniform vec3 uT1;
uniform vec3 uT2;
uniform float uFly;
uniform float uSpark;
uniform float uHeadR;
uniform float uEarthR;
uniform float uSize;
uniform float uPixelRatio;
uniform vec3 uColor;
uniform float uDim;

varying float vAlpha;
varying vec3 vColor;

void main() {
  vec3 dir = normalize(aSeed.xyz + vec3(1e-4));
  float after = smoothstep(0.0, 0.12, uSpark); // head and trail fade after contact
  vec3 head = mix(uStart, uEnd, uFly);
  vec3 p;
  float alpha;
  float size;
  vec3 col;

  if (aRole > 1.5 && uSpark > 0.0) {
    // Spark: out along the surface, up and back down onto it.
    float k = clamp(uSpark * (0.75 + 0.5 * aSeed.w), 0.0, 1.0);
    float a = aSeed.x * 12.566;
    vec3 t = uT1 * cos(a) + uT2 * sin(a);
    float dist = uEarthR * (0.14 + 0.24 * fract(aSeed.y * 7.3 + 0.5));
    float h = uEarthR * (0.05 + 0.09 * fract(aSeed.z * 5.1 + 0.5));
    float dk = dist * k;
    p = uEnd + t * dk + uN * (h * 4.0 * k * (1.0 - k) - dk * dk / (2.0 * uEarthR));
    alpha = 1.0 - smoothstep(0.7, 1.0, k);
    size = 1.1;
    col = mix(uColor, vec3(1.0), 0.35);
  } else if (aRole > 0.5 && aRole < 1.5) {
    // Trail: further back along the path, wider and fainter with distance.
    float u = aSeed.w;
    float f = uFly - u * 0.34;
    p = mix(uStart, uEnd, max(f, 0.0)) + dir * uHeadR * (0.5 + u * 4.0) * fract(aSeed.x * 3.7 + 0.5);
    alpha = pow(1.0 - u, 1.4) * step(0.0, f) * (1.0 - after);
    size = 1.5 - u * 0.7;
    col = mix(uColor, vec3(1.0), 0.25 * (1.0 - u));
  } else {
    // Head: a tight cluster, brightest (and whitest) at its core.
    float r = pow(aSeed.w, 1.5);
    p = head + dir * uHeadR * r;
    alpha = (1.0 - after) * (1.4 - r * 0.6);
    size = 2.4 - r * 0.9;
    col = mix(uColor, vec3(1.0), 0.65 * (1.0 - r));
  }
  alpha *= step(0.0001, uFly);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = max(1.0, uSize * size * uPixelRatio * (4.0 / -mv.z));
  vAlpha = alpha * uDim;
  vColor = col;
}
`;

export const asteroidFragmentShader = /* glsl */ `
varying float vAlpha;
varying vec3 vColor;

void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float a = pow(1.0 - d * 2.0, 1.6);
  gl_FragColor = vec4(vColor, a * vAlpha);
}
`;
