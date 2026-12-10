/** A loose, calm sphere: where Chapter III settles before Chapter IV. */
import { gauss } from './gauss';

export function buildSphere(count, rand) {
  const position = new Float32Array(count * 3);
  const style = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const u = rand() * 2 - 1;
    const th = rand() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const halo = rand() < 0.2;
    const r = halo ? 1.15 + rand() * 0.5 : 1 + gauss(rand) * 0.06;
    position[i * 3] = s * Math.cos(th) * r;
    position[i * 3 + 1] = u * r;
    position[i * 3 + 2] = s * Math.sin(th) * r;
    style[i * 4] = rand() < 0.1 ? 1 : 0;
    style[i * 4 + 1] = halo ? 0.12 : 0.35 + rand() * 0.2;
    style[i * 4 + 2] = 0.9;
    style[i * 4 + 3] = 0;
  }
  return { position, style, joined: count };
}
