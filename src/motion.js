export const TURN = Math.PI * 2;
export const DEG = Math.PI / 180;
export const mod = (n, m) => ((n % m) + m) % m;
export const shortest = delta => mod(delta + Math.PI, TURN) - Math.PI;
export const frameAt = (angle, { cycles, sensitivity, direction, frames }) =>
  Math.floor(mod(angle / TURN * cycles * sensitivity * direction * frames + 1e-9, frames));

// Clockwise angles, measured looking down at a face-up screen. Never wrap
// the accumulator: a reverse turn subtracts the angle it actually traversed.
export class Rotation {
  angle = 0;
  velocity = 0;
  source = '';
  last = null;
  unwrapped = null;
  latest = -Infinity;
  moving = false;
  reference = 0;
  phaseZero = 0;
  screen = 0;

  use(source) {
    this.source = source;
    this.last = this.unwrapped = null;
    this.latest = -Infinity;
    this.velocity = 0;
    this.moving = false;
  }

  setScreen(angle) { this.screen = angle; }
  calibrate() { this.reference = this.angle + this.screen; this.phaseZero = this.angle; }
  get artworkAngle() { return -(this.angle + this.screen - this.reference); }
  get travel() { return this.angle - this.phaseZero; }

  gyro(z, time) {
    if (!Number.isFinite(z) || !Number.isFinite(time)) return false;
    if (this.source !== 'gyro') this.use('gyro');
    const dt = (time - (this.last ?? time)) / 1000;
    this.last = this.latest = time;
    // Hysteresis around sensor noise. Integrate the unlagged rate outside it;
    // smooth only the readout so braking never leaves phantom movement.
    this.moving = Math.abs(z) >= (this.moving ? .35 : .85);
    const rate = this.moving ? -z * DEG : 0;
    if (dt > 0 && dt <= .25) this.angle += rate * dt;
    this.velocity = rate === 0 ? 0 : this.velocity * .28 + rate * .72;
    return true;
  }

  orientation(alpha, time) {
    if (!Number.isFinite(alpha) || !Number.isFinite(time)) return false;
    if (time - this.latest < 500 && this.source === 'gyro') return false;
    if (this.source !== 'orientation') this.use('orientation');
    const heading = -alpha * DEG;
    const dt = (time - (this.last ?? time)) / 1000;
    if (this.unwrapped === null || dt > .25 || dt < 0) this.unwrapped = heading;
    const delta = shortest(heading - this.unwrapped);
    // Keep the last accepted heading so slow movement can clear the noise
    // threshold instead of having each small sample thrown away forever.
    if (dt > 0 && Math.abs(delta) > .65 * DEG) {
      this.angle += delta;
      this.unwrapped = heading;
      this.velocity = this.velocity * .36 + (delta / dt) * .64;
    } else this.velocity *= .48;
    this.last = this.latest = time;
    return true;
  }

  manual(delta, seconds = 0) {
    this.angle += delta;
    this.velocity = seconds > 0 ? delta / seconds : 0;
  }

  idle(now) {
    if (now - this.latest > 220) { this.velocity = 0; this.moving = false; }
  }
}

const DRAG = 1.65;
export function coast(velocity, seconds) {
  const next = velocity * Math.exp(-DRAG * seconds);
  return { delta: (velocity - next) / DRAG, velocity: Math.abs(next) < .055 ? 0 : next };
}
