/**
 * The dot-com bubble: a skyline of rising bars on a disc, contained in a dome.
 * Bars are tallest in the middle (height limited by the dome) and their faces
 * are quantised into floors so they read as buildings. A sparse green shell
 * outlines the dome. Local origin is the centre of the ground disc.
 */

export const BUBBLE = {
  radius: 1.5,
  burstCenterY: 0.6, // local y of the burst origin (× scale.y at runtime)
};

const SHELL_SHARE = 0.1;
const GRID_X = 0.15;
const GRID_Z = 0.24;
const DEPTH = 0.5; // the skyline is a few rows deep, so bars don't stack into a blur
const FLOOR = 0.075;

export function buildBubble(count, rand) {
  const R = BUBBLE.radius;
  const position = new Float32Array(count * 3);
  const style = new Float32Array(count * 4);

  // Bars on a wide, shallow grid inside the dome's footprint.
  const bars = [];
  let total = 0;
  for (let gx = -R * 0.86; gx <= R * 0.86; gx += GRID_X) {
    for (let gz = -R * DEPTH; gz <= R * DEPTH; gz += GRID_Z) {
      const r = Math.hypot(gx, gz);
      if (r > R * 0.88) continue;
      if (rand() < 0.1) continue;
      const dome = Math.sqrt(R * R - r * r) * 0.92;
      const h = Math.max(FLOOR * 2, dome * (0.2 + 0.8 * Math.pow(rand(), 0.7)));
      const foot = 0.07 + rand() * 0.04;
      bars.push({ x: gx + (rand() - 0.5) * 0.03, z: gz + (rand() - 0.5) * 0.05, h, foot });
      total += h * foot;
    }
  }

  const shellN = Math.floor(count * SHELL_SHARE);
  const barN = count - shellN;
  let i = 0;
  const put = (x, y, z, cm, br, sz) => {
    position[i * 3] = x;
    position[i * 3 + 1] = y;
    position[i * 3 + 2] = z;
    style[i * 4] = cm;
    style[i * 4 + 1] = br;
    style[i * 4 + 2] = sz;
    style[i * 4 + 3] = 0;
    i++;
  };

  // Points sit on the bar's edges: vertical corners, floor lines, roof outline.
  for (let b = 0; b < bars.length && i < barN; b++) {
    const bar = bars[b];
    const n = b === bars.length - 1 ? barN - i : Math.round(((bar.h * bar.foot) / total) * barN);
    const green = rand() < 0.18;
    const hw = bar.foot / 2;
    const floors = Math.max(1, Math.floor(bar.h / FLOOR));
    for (let k = 0; k < n && i < barN; k++) {
      let x;
      let y;
      let z;
      const pick = rand();
      if (pick < 0.5) {
        const corner = Math.floor(rand() * 4);
        x = corner & 1 ? hw : -hw;
        z = corner & 2 ? hw : -hw;
        y = rand() * bar.h;
      } else if (pick < 0.88) {
        // a floor line on one of the four faces
        const side = Math.floor(rand() * 4);
        const t = (rand() - 0.5) * bar.foot;
        x = side === 0 ? -hw : side === 1 ? hw : t;
        z = side === 2 ? -hw : side === 3 ? hw : t;
        y = (1 + Math.floor(rand() * floors)) * (bar.h / floors);
      } else {
        // roof outline
        const side = Math.floor(rand() * 4);
        const t = (rand() - 0.5) * bar.foot;
        x = side === 0 ? -hw : side === 1 ? hw : t;
        z = side === 2 ? -hw : side === 3 ? hw : t;
        y = bar.h;
      }
      const top = y / R;
      const front = 0.75 + 0.25 * (bar.z / (R * DEPTH)); // nearer rows a touch brighter
      put(bar.x + x, y, bar.z + z, green ? 1 : rand() < 0.06 ? 1 : 0, (0.5 + top * 0.5 + rand() * 0.1) * front, 1.15);
    }
  }
  while (i < barN) put(0, 0, 0, 0, 0, 0);

  // Dome shell: sparse, green-leaning.
  while (i < count) {
    const y = rand() * R;
    const th = rand() * Math.PI * 2;
    const r = Math.sqrt(R * R - y * y);
    put(Math.cos(th) * r, y, Math.sin(th) * r * DEPTH * 1.6, 0.55 + rand() * 0.45, 0.2 + rand() * 0.12, 1);
  }

  return { position, style, joined: count };
}
