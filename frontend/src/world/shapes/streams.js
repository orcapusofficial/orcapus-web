/**
 * What We Engineer · slow horizontal data streams, faint and low contrast.
 * position.x is a phase in [0, 1) along the stream; the shader advances it on
 * the clock and wraps it across the viewport. position.y / z = the lane.
 * style.w = the lane's speed.
 */
import { gauss } from './gauss';

export function buildStreams(count, rand) {
  const position = new Float32Array(count * 3);
  const style = new Float32Array(count * 4);
  const lanes = Array.from({ length: 56 }, () => ({
    y: (rand() * 2 - 1) * 2.6,
    z: (rand() - 0.5) * 2,
    speed: 0.006 + rand() * 0.02,
    dash: 6 + Math.floor(rand() * 18),
    green: rand() < 0.12,
  }));
  for (let i = 0; i < count; i++) {
    const l = lanes[Math.floor(rand() * lanes.length)];
    // Packets: particles bunch into dashes along the lane.
    const packet = Math.floor(rand() * l.dash);
    const x = (packet + rand() * 0.35) / l.dash;
    position.set([x, l.y + gauss(rand) * 0.006, l.z], i * 3);
    style.set([l.green ? 1 : 0, 0.16 + rand() * 0.16, 0.8, l.speed], i * 4);
  }
  return { position, style, joined: count };
}
