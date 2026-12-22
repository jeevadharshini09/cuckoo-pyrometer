/**
 * Deterministic math, pendulum-chime kinematics, and collision helpers
 * for G1393: Cuckoo Pyrometer.
 */

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * clamp(t, 0, 1);
}

export function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

export function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

/**
 * Wraps an integer index cleanly into [0, length - 1].
 */
export function wrapIndex(index, length) {
  if (length <= 0) return 0;
  return ((index % length) + length) % length;
}

/**
 * Computes current pendulum angle in degrees using smooth harmonic oscillation.
 */
export function computePendulumAngleDeg(phaseRad, maxAngleDeg) {
  return Math.sin(phaseRad) * maxAngleDeg;
}

/**
 * Returns true when the swinging pendulum is inside the central chime sweet spot.
 */
export function isPendulumInSweetSpot(angleDeg, sweetSpotDeg) {
  return Math.abs(angleDeg) <= sweetSpotDeg;
}

/**
 * Tests circle-vs-circle sprite collision (player striker vs moving cuckoo weight)
 * and returns outward push normal + penetration depth.
 */
export function circleIntersectsCircle(x1, y1, r1, x2, y2, r2) {
  const dx = x1 - x2;
  const dy = y1 - y2;
  const minDist = r1 + r2;
  const distSq = dx * dx + dy * dy;

  if (distSq > minDist * minDist) {
    return { hit: false, nx: 0, ny: 0, penetration: 0 };
  }

  const dist = Math.sqrt(distSq);
  const nx = dist > 1e-6 ? dx / dist : 0;
  const ny = dist > 1e-6 ? dy / dist : 1;
  return {
    hit: true,
    nx,
    ny,
    penetration: minDist - dist,
  };
}
