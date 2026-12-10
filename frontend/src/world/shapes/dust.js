/** Scattered dust across a wide volume: where the opening starts. */
export function buildDust(count, rand) {
  const position = new Float32Array(count * 3);
  const style = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    // Uniform direction, radius biased outward: a wide, thin haze.
    const u = rand() * 2 - 1;
    const th = rand() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const r = 2.2 + Math.pow(rand(), 0.6) * 7.5;
    position[i * 3] = s * Math.cos(th) * r * 1.4;
    position[i * 3 + 1] = u * r * 0.8;
    position[i * 3 + 2] = s * Math.sin(th) * r - 1.5;
    style[i * 4] = rand() < 0.08 ? 1 : 0;
    style[i * 4 + 1] = 0.16 + rand() * 0.14;
    style[i * 4 + 2] = 0.7 + rand() * 0.5;
    style[i * 4 + 3] = 0;
  }
  return { position, style, joined: 0 };
}
