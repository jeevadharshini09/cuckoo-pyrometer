import { CANVAS_HEIGHT, CANVAS_WIDTH, GAME_CONFIG } from './config.js';
import { clamp, distance } from './math.js';

/**
 * Finds the nearest pyrometer node within `maxDistance` of (x, y).
 */
export function findNearestNode(state, x, y, maxDistance = GAME_CONFIG.interactRadius) {
  let best = null;
  let bestDist = maxDistance;
  for (let i = 0; i < state.nodes.length; i += 1) {
    const node = state.nodes[i];
    const d = distance(x, y, node.x, node.y);
    if (d <= bestDist) {
      bestDist = d;
      best = { node, index: i, distance: d };
    }
  }
  return best;
}

/**
 * Updates the clockmaker striker sprite: movement, cuckoo-weight knockback/stun,
 * attic boundary clamping, and nearest pyrometer unit proximity.
 */
export function updatePlayer(state, inputState, bounds, dt) {
  const { player } = state;

  if (player.invulnTimer > 0) {
    player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  }
  if (player.stunTimer > 0) {
    player.stunTimer = Math.max(0, player.stunTimer - dt);
  }

  let moveX = 0;
  let moveY = 0;

  if (player.stunTimer <= 0) {
    moveX = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
    moveY = (inputState.down ? 1 : 0) - (inputState.up ? 1 : 0);

    if (moveX !== 0 || moveY !== 0) {
      inputState.moveTarget = null;
      const len = Math.hypot(moveX, moveY);
      moveX /= len;
      moveY /= len;
    } else if (inputState.moveTarget) {
      const dx = inputState.moveTarget.x - player.x;
      const dy = inputState.moveTarget.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 6) {
        inputState.moveTarget = null;
      } else {
        moveX = dx / dist;
        moveY = dy / dist;
      }
    }
  }

  // Smoothly decay knockback velocity from cuckoo weight collisions
  const knockDecay = Math.max(0, 1 - dt * 7);
  player.knockVx *= knockDecay;
  player.knockVy *= knockDecay;

  player.vx = moveX * GAME_CONFIG.playerSpeed + player.knockVx;
  player.vy = moveY * GAME_CONFIG.playerSpeed + player.knockVy;

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  const minX = bounds?.minX ?? 56;
  const maxX = bounds?.maxX ?? CANVAS_WIDTH - 56;
  const minY = bounds?.minY ?? 190;
  const maxY = bounds?.maxY ?? CANVAS_HEIGHT - 45;

  player.x = clamp(player.x, minX, maxX);
  player.y = clamp(player.y, minY, maxY);

  if (Math.hypot(moveX, moveY) > 0.1) {
    player.facingAngle = Math.atan2(moveY, moveX);
  }

  const nearest = findNearestNode(state, player.x, player.y, GAME_CONFIG.interactRadius);
  if (nearest) {
    player.activeNodeId = nearest.node.id;
    state.selectedNodeIndex = nearest.index;
  } else {
    player.activeNodeId = null;
  }

  return { activeNodeId: player.activeNodeId };
}
