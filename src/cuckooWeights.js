import { GAME_CONFIG, GAME_STATES } from './config.js';
import { circleIntersectsCircle, clamp, distance } from './math.js';
import { adjustCoreIntegrity, setStatusMessage } from './state.js';

/**
 * Finds the kiln zone closest to a given (x, y) point.
 */
function findNearestKiln(state, x, y) {
  let nearest = null;
  let bestDist = Infinity;
  for (const kiln of state.kilns) {
    const d = distance(x, y, kiln.x, kiln.y);
    if (d < bestDist) {
      bestDist = d;
      nearest = kiln;
    }
  }
  return nearest;
}

/**
 * Updates moving unsynchronized cuckoo weights and resolves sprite collisions
 * against the player striker. Level 1 has no active cuckoo weights; Level 2
 * runs three unsynchronized swinging/dropping weights that block routes.
 *
 * Returns { hit: boolean, weightId: string | null }.
 */
export function updateCuckooWeights(state, dt, bounds = null) {
  if (!state.cuckooWeights || state.cuckooWeights.length === 0) {
    return { hit: false, weightId: null };
  }

  for (const weight of state.cuckooWeights) {
    weight.prevX = weight.x;
    weight.prevY = weight.y;
    weight.phase += dt;

    const t = weight.phase + (weight.phaseOffset ?? 0);
    weight.x = weight.baseX + Math.sin(t * (weight.speedX ?? 1.6)) * (weight.ampX ?? 0);
    weight.y = weight.baseY + Math.cos(t * (weight.speedY ?? 2.1)) * (weight.ampY ?? 0);
  }

  if (state.mode !== GAME_STATES.PLAYING) {
    return { hit: false, weightId: null };
  }

  const { player } = state;
  if (player.invulnTimer > 0) {
    return { hit: false, weightId: null };
  }

  for (const weight of state.cuckooWeights) {
    const hitInfo = circleIntersectsCircle(
      player.x,
      player.y,
      player.radius,
      weight.x,
      weight.y,
      weight.radius ?? 19,
    );

    if (hitInfo.hit) {
      player.invulnTimer = GAME_CONFIG.hitInvulnSeconds;
      player.stunTimer = GAME_CONFIG.hitStunSeconds;
      player.x += hitInfo.nx * (hitInfo.penetration + 10);
      player.y += hitInfo.ny * (hitInfo.penetration + 10);
      player.knockVx = hitInfo.nx * GAME_CONFIG.weightKnockbackSpeed;
      player.knockVy = hitInfo.ny * GAME_CONFIG.weightKnockbackSpeed;

      if (bounds) {
        player.x = clamp(player.x, bounds.minX, bounds.maxX);
        player.y = clamp(player.y, bounds.minY, bounds.maxY);
      }

      const joltedKiln = findNearestKiln(state, weight.x, weight.y);
      setStatusMessage(state, 'Struck by unsynchronized cuckoo weight! Route blocked!', 2.1);

      if (joltedKiln) {
        adjustCoreIntegrity(
          state,
          joltedKiln,
          -GAME_CONFIG.weightHitCoreDamage,
          'Fragile core shattered by cuckoo weight shockwave!',
        );
      }

      return { hit: true, weightId: weight.id };
    }
  }

  return { hit: false, weightId: null };
}
